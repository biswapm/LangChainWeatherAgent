import "dotenv/config";
import { AzureChatOpenAI } from "@langchain/openai";
import { createAgent, ReactAgent } from "langchain";
import { calculatorTool, currentTimeTool, weatherTool } from "./tools";

const tools = [weatherTool, calculatorTool, currentTimeTool];

export function buildAgent(): ReactAgent {
  const model = new AzureChatOpenAI({
    // Read from .env: AZURE_OPENAI_ENDPOINT, AZURE_OPENAI_API_KEY, AZURE_OPENAI_API_VERSION
    azureOpenAIApiDeploymentName: process.env["AZURE_OPENAI_DEPLOYMENT"]!,
    temperature: 0,
  });

  return createAgent({
    model,
    tools,
    systemPrompt:
      "You are a helpful assistant with access to weather, calculator, and time tools. " +
      "Use tools whenever they can answer the user's question accurately.",
  });
}
