
import type { IncomingMessage, ServerResponse } from 'node:http';

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  res.setHeader('Content-Type', 'application/json');

  if (req.method !== 'GET') {
    res.statusCode = 405;
    res.setHeader('Allow', 'GET');
    res.end(JSON.stringify({ error: 'Método no permitido' }));
    return;
  }

  const appKey = process.env.YVP_APP_KEY;

  if (!appKey) {
    console.error('Falta configurar YVP_APP_KEY');
    res.statusCode = 500;
    res.end(JSON.stringify({
      error: 'Configuración del servidor incompleta'
    }));
    return;
  }

  try {
    const requestUrl = new URL(
      req.url ?? '/',
      'http://localhost'
    );

    const bibleId = requestUrl.searchParams.get('bible_id');
    const passageId = requestUrl.searchParams.get('passage_id');

    let youVersionUrl: URL;

    if (bibleId || passageId) {
      if (
        !bibleId ||
        !passageId ||
        !/^\d+$/.test(bibleId) ||
        !/^[A-Za-z0-9.]+(?:-[A-Za-z0-9.]+)?$/.test(passageId)
      ) {
        res.statusCode = 400;
        res.end(JSON.stringify({
          error: 'Los parámetros bible_id y passage_id son inválidos o están incompletos.'
        }));
        return;
      }

      youVersionUrl = new URL(
        `https://api.youversion.com/v1/bibles/${encodeURIComponent(bibleId)}/passages/${encodeURIComponent(passageId)}`
      );
    } else {
      youVersionUrl = new URL(
        'https://api.youversion.com/v1/bibles'
      );

      youVersionUrl.searchParams.append('language_ranges[]', 'es');
      youVersionUrl.searchParams.set('page_size', '99');

      const pageToken = requestUrl.searchParams.get('page_token');

      if (pageToken) {
        youVersionUrl.searchParams.set('page_token', pageToken);
      }
    }

    const response = await fetch(youVersionUrl, {
      method: 'GET',
      headers: {
        'X-YVP-App-Key': appKey,
        Accept: 'application/json'
      }
    });

    if (!response.ok) {
      const errorBody = await response.text();

      console.error(
        'Error de YouVersion:',
        response.status,
        errorBody
      );

      res.statusCode = response.status;
      res.end(JSON.stringify({
        error: response.status === 404
          ? 'No se encontró el pasaje solicitado.'
          : 'No se pudo consultar YouVersion.'
      }));
      return;
    }

    const data = await response.json();

    res.statusCode = 200;
    res.setHeader(
      'Cache-Control',
      response.headers.get('Cache-Control') || 'no-store'
    );

    res.end(JSON.stringify(data));

  } catch (error) {
    console.error('Error consultando YouVersion:', error);

    res.statusCode = 500;
    res.end(JSON.stringify({
      error: 'Error interno consultando YouVersion.'
    }));
  }
}
