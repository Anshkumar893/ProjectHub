import axios from 'axios';

const EMERGENT_LLM_URL = process.env.EMERGENT_LLM_URL || 'https://integrations.emergentagent.com/llm/chat/completions';
const EMERGENT_LLM_KEY = process.env.EMERGENT_LLM_KEY;

/**
 * Call OpenAI-compatible LLM via Emergent proxy
 * @param {string} systemMessage - System prompt
 * @param {string} userMessage - User message
 * @param {string} model - Model name (default: gpt-5.2)
 * @returns {Promise<string>} - Assistant response text
 */
export const chatCompletion = async (systemMessage, userMessage, model = 'gpt-5.2') => {
  try {
    const response = await axios.post(
      EMERGENT_LLM_URL,
      {
        model,
        messages: [
          { role: 'system', content: systemMessage },
          { role: 'user', content: userMessage },
        ],
      },
      {
        headers: {
          Authorization: `Bearer ${EMERGENT_LLM_KEY}`,
          'Content-Type': 'application/json',
        },
        timeout: 60000,
      }
    );

    return response.data.choices[0].message.content;
  } catch (error) {
    console.error('LLM call failed:', error.response?.data || error.message);
    throw new Error('AI service unavailable');
  }
};

/**
 * Generate project summary
 */
export const generateProjectSummary = async (description, technologyStack = []) => {
  const prompt = `
Analyze this project and provide a concise 2-3 sentence summary:

Project Description: ${description}
Technology Stack: ${technologyStack.join(', ')}

Provide only the summary, nothing else.
`;

  return chatCompletion(
    'You are an AI assistant that analyzes software projects.',
    prompt
  );
};

/**
 * Generate roadmap suggestions
 */
export const generateRoadmapSuggestions = async (description, status = 'IDEA', technologyStack = []) => {
  const prompt = `
Project: ${description}
Current Status: ${status}
Tech Stack: ${technologyStack.join(', ')}

Provide 5 actionable next steps or milestones for this project. Format as a numbered list.
`;

  const responseText = await chatCompletion(
    'You are an AI assistant that helps developers plan their projects.',
    prompt
  );

  // Parse into list
  const suggestions = responseText
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && (/^\d+[.)]/.test(line) || line.startsWith('-')));

  return suggestions;
};

/**
 * Summarize a development update
 */
export const summarizeUpdate = async (content) => {
  const prompt = `Summarize this development update in 1-2 sentences:\n\n${content}`;
  return chatCompletion('You are an AI assistant that summarizes development updates.', prompt);
};
