import { Annotation, StateGraph, END } from "@langchain/langgraph";
import { BaseMessage, HumanMessage, SystemMessage } from "@langchain/core/messages";
import { getChatModel } from "../config/models.js";
import { retrieveContext, RetrievedContext } from "../retriever/retriever.js";
import { sanitizeRagContext, sanitizeUserInput } from "../../utils/sanitize.js";
import { SYSTEM_PROMPT } from "../prompts/systemPrompt.js";
import { ISourceCitation } from "../../models/Message.js";
import { isJujutsuQueryHeuristic, isContextRelevantHeuristic } from "./queryHeuristics.js";
import { parseGeminiError } from "../../utils/geminiError.js";

export interface AgentInput {
  query: string;
  sessionId: string;
  history: BaseMessage[];
  onToken?: (token: string) => void;
  signal?: AbortSignal;
}

export interface AgentOutput {
  response: string;
  sources: ISourceCitation[];
  isJujutsuQuery: boolean;
  refused: boolean;
}

const AgentState = Annotation.Root({
  query: Annotation<string>(),
  history: Annotation<BaseMessage[]>(),
  isJujutsuQuery: Annotation<boolean>(),
  retrievedContext: Annotation<RetrievedContext | null>(),
  isRelevant: Annotation<boolean>(),
  response: Annotation<string>(),
  sources: Annotation<ISourceCitation[]>(),
  refused: Annotation<boolean>(),
  onToken: Annotation<((token: string) => void) | undefined>(),
  signal: Annotation<AbortSignal | undefined>(),
});

async function classifyQuery(state: typeof AgentState.State) {
  const sanitized = sanitizeUserInput(state.query);
  return { isJujutsuQuery: isJujutsuQueryHeuristic(sanitized) };
}

async function handleNonJujutsuQuery(state: typeof AgentState.State) {
  const refusal =
    "I am AI Jujutsu Sensei, your dedicated Japanese Jujutsu instructor. " +
    "I can only help with Jujutsu-related topics such as techniques, throws, locks, " +
    "chokes, kata, training methods, and martial arts philosophy. " +
    "Please ask me something about Jujutsu!";

  if (state.onToken) {
    state.onToken(refusal);
  }

  return {
    response: refusal,
    sources: [] as ISourceCitation[],
    refused: true,
  };
}

async function retrieveDocuments(state: typeof AgentState.State) {
  const sanitized = sanitizeUserInput(state.query);
  const context = await retrieveContext(sanitized);
  return { retrievedContext: context };
}

async function checkRelevance(state: typeof AgentState.State) {
  if (!state.retrievedContext?.contextText) {
    return { isRelevant: false };
  }

  const isRelevant = isContextRelevantHeuristic(
    state.retrievedContext.contextText,
    state.retrievedContext.documents.length
  );

  return { isRelevant };
}

async function generateResponse(state: typeof AgentState.State) {
  const model = getChatModel(true);
  const sanitizedQuery = sanitizeUserInput(state.query);
  const context = state.retrievedContext;
  const sanitizedContext = context ? sanitizeRagContext(context.contextText) : "";

  const contextBlock = context?.contextText
    ? `\n\nRetrieved Knowledge:\n${sanitizedContext}`
    : "\n\nNo relevant documents were found in the knowledge base.";

  const messages: BaseMessage[] = [
    new SystemMessage(SYSTEM_PROMPT + contextBlock),
    ...state.history,
    new HumanMessage(sanitizedQuery),
  ];

  let fullResponse = "";

  try {
    if (state.onToken) {
      const stream = await model.stream(messages, { signal: state.signal });

      for await (const chunk of stream) {
        if (state.signal?.aborted) break;
        const token =
          typeof chunk.content === "string" ? chunk.content : String(chunk.content ?? "");
        fullResponse += token;
        state.onToken(token);
      }
    } else {
      const result = await model.invoke(messages, { signal: state.signal });
      fullResponse =
        typeof result.content === "string" ? result.content : JSON.stringify(result.content);
    }
  } catch (error) {
    const parsed = parseGeminiError(error);
    console.error(parsed.logMessage);
    throw new Error(parsed.userMessage);
  }

  return {
    response: fullResponse,
    sources: context?.sources ?? [],
    refused: false,
  };
}

async function handleIrrelevantContext(state: typeof AgentState.State) {
  const response =
    "I couldn't find relevant information about that in your Jujutsu documents. " +
    "Could you rephrase your question or ask about a specific technique, throw, lock, or training method?";

  if (state.onToken) {
    state.onToken(response);
  }

  return {
    response,
    sources: state.retrievedContext?.sources ?? [],
    refused: false,
  };
}

function routeAfterClassification(state: typeof AgentState.State): string {
  return state.isJujutsuQuery ? "retrieve" : "refuse";
}

function routeAfterRelevance(state: typeof AgentState.State): string {
  return state.isRelevant ? "generate" : "irrelevant";
}

export function buildJujutsuAgent() {
  const graph = new StateGraph(AgentState)
    .addNode("classify", classifyQuery)
    .addNode("refuse", handleNonJujutsuQuery)
    .addNode("retrieve", retrieveDocuments)
    .addNode("checkRelevance", checkRelevance)
    .addNode("generate", generateResponse)
    .addNode("irrelevant", handleIrrelevantContext)
    .addEdge("__start__", "classify")
    .addConditionalEdges("classify", routeAfterClassification, {
      retrieve: "retrieve",
      refuse: "refuse",
    })
    .addEdge("retrieve", "checkRelevance")
    .addConditionalEdges("checkRelevance", routeAfterRelevance, {
      generate: "generate",
      irrelevant: "irrelevant",
    })
    .addEdge("refuse", END)
    .addEdge("generate", END)
    .addEdge("irrelevant", END);

  return graph.compile();
}

export async function runJujutsuAgent(input: AgentInput): Promise<AgentOutput> {
  const agent = buildJujutsuAgent();

  const result = await agent.invoke({
    query: input.query,
    history: input.history,
    isJujutsuQuery: false,
    retrievedContext: null,
    isRelevant: false,
    response: "",
    sources: [],
    refused: false,
    onToken: input.onToken,
    signal: input.signal,
  });

  return {
    response: result.response,
    sources: result.sources,
    isJujutsuQuery: result.isJujutsuQuery,
    refused: result.refused,
  };
}
