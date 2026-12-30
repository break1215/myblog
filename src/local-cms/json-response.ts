export async function readJsonResponse<T>(response: Response): Promise<T> {
  const { ok, status } = response;
  const contentType = response.headers.get('content-type') ?? '';
  const isJson = /(?:^|\s|;)application\/(?:[\w.-]+\+)?json(?:\s*;|\s*$)/i.test(contentType);
  const context = 'HTTP ' + status + '，' + (contentType || '无 Content-Type') + '，' + response.url;
  if (!isJson) {
    throw new Error('服务未返回 JSON（' + context + '）。若为 404，请确认已用 KEYSTATIC_LOCAL=1 重启本地开发服务。');
  }
  let result: T & { error?: string };
  try {
    result = await response.json() as T & { error?: string };
  } catch {
    throw new Error('服务返回的 JSON 无法解析（' + context + '）。');
  }
  if (!ok) throw new Error(result.error || '请求失败（' + context + '）。');
  return result;
}
