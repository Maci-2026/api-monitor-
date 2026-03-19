// 所有已知模型列表，支持模糊搜索
export const KNOWN_MODELS = [
  // OpenAI
  'gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-4', 'gpt-3.5-turbo',
  'gpt-4o-2024-11-20', 'gpt-4o-2024-08-06', 'gpt-4o-mini-2024-07-18',
  'o1', 'o1-mini', 'o1-preview', 'o3', 'o3-mini', 'o4-mini',
  // Anthropic
  'claude-opus-4-6', 'claude-sonnet-4-6', 'claude-haiku-4-5',
  'claude-3-5-sonnet-20241022', 'claude-3-5-haiku-20241022',
  'claude-3-opus-20240229', 'claude-3-sonnet-20240229', 'claude-3-haiku-20240307',
  // Google
  'gemini-2.0-flash', 'gemini-2.0-flash-lite', 'gemini-1.5-pro', 'gemini-1.5-flash',
  'gemini-pro', 'gemini-ultra',
  // 国产模型 - 阿里通义
  'qwen-max', 'qwen-plus', 'qwen-turbo', 'qwen-long',
  'qwen2.5-72b-instruct', 'qwen2.5-32b-instruct', 'qwen2.5-14b-instruct',
  'qwen2.5-7b-instruct', 'qwq-32b', 'qwq-plus',
  // 国产模型 - 百度文心
  'ernie-4.0', 'ernie-3.5', 'ernie-speed', 'ernie-lite',
  'ernie-4.0-turbo', 'ernie-3.5-128k',
  // 国产模型 - 智谱 GLM
  'glm-4', 'glm-4-plus', 'glm-4-air', 'glm-4-flash', 'glm-4-long',
  'glm-3-turbo', 'chatglm3-6b',
  // 国产模型 - 月之暗面 Moonshot
  'moonshot-v1-8k', 'moonshot-v1-32k', 'moonshot-v1-128k',
  // 国产模型 - 深度求索 DeepSeek
  'deepseek-chat', 'deepseek-coder', 'deepseek-reasoner',
  'deepseek-v3', 'deepseek-r1', 'deepseek-r1-distill-qwen-32b',
  // 国产模型 - 零一万物
  'yi-large', 'yi-medium', 'yi-spark', 'yi-large-turbo',
  // 国产模型 - 讯飞星火
  'spark-max', 'spark-pro', 'spark-lite', 'spark-ultra',
  // 国产模型 - 百川
  'baichuan2-turbo', 'baichuan2-53b', 'baichuan-4',
  // 国产模型 - MiniMax
  'abab6.5s-chat', 'abab6.5-chat', 'abab5.5-chat',
  // 国产模型 - 混元
  'hunyuan-pro', 'hunyuan-standard', 'hunyuan-lite',
  // Meta
  'llama-3.3-70b', 'llama-3.1-405b', 'llama-3.1-70b', 'llama-3.1-8b',
  // Mistral
  'mistral-large', 'mistral-medium', 'mistral-small', 'mixtral-8x7b',
  // 其他
  'command-r-plus', 'command-r', 'command',
]

export function searchModels(query: string): string[] {
  if (!query) return KNOWN_MODELS.slice(0, 20)
  const q = query.toLowerCase()
  return KNOWN_MODELS.filter(m => m.toLowerCase().includes(q)).slice(0, 20)
}
