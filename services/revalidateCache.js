import 'dotenv/config';

/** Notify the Next.js app after a successful API mutation. The DB write remains authoritative. */
export async function revalidateCache(tag = 'projects') {
  const revalidateUrl = process.env.NEXT_REVALIDATE_URL;
  const revalidateSecret = process.env.NEXT_REVALIDATE_SECRET;
  const requestedTag = Array.isArray(tag) ? tag[0] : tag;

  if (!revalidateUrl) {
    console.warn('NEXT_REVALIDATE_URL is not configured; cache notification skipped');
    return false;
  }
  if (!revalidateSecret) {
    console.warn('NEXT_REVALIDATE_SECRET is not configured; cache notification skipped');
    return false;
  }
  if (!requestedTag) {
    console.warn('A cache revalidation tag is required; cache notification skipped');
    return false;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(revalidateUrl, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
      },
      body: JSON.stringify({ secret: revalidateSecret, tag: requestedTag }),
      signal: controller.signal,
    });
    if (!response.ok) {
      console.error(`Next.js cache revalidation failed with HTTP ${response.status}`);
      return false;
    }
    return true;
  } catch (error) {
    console.error('Next.js cache revalidation request failed', error);
    return false;
  } finally {
    clearTimeout(timeout);
  }
}
