export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'GET') {
      return Response.json(
        { error: 'Método no permitido' },
        { status: 405 }
      );
    }

    const appKey = process.env.YVP_APP_KEY;

    if (!appKey) {
      console.error('Falta configurar YVP_APP_KEY');

      return Response.json(
        { error: 'Configuración del servidor incompleta' },
        { status: 500 }
      );
    }

    try {
      const requestUrl = new URL(request.url);
      const pageToken = requestUrl.searchParams.get('page_token');

      const youVersionUrl = new URL(
        'https://api.youversion.com/v1/bibles'
      );

      youVersionUrl.searchParams.append('language_ranges[]', 'es');
      youVersionUrl.searchParams.set('page_size', '99');

      if (pageToken) {
        youVersionUrl.searchParams.set('page_token', pageToken);
      }

      const response = await fetch(youVersionUrl, {
        method: 'GET',
        headers: {
          'X-YVP-App-Key': appKey,
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        console.error(
          'Error de YouVersion:',
          response.status
        );

        return Response.json(
          { error: 'No se pudo consultar el catálogo de Biblias' },
          { status: response.status }
        );
      }

      const data = await response.json();

      const headers = new Headers({
        'Content-Type': 'application/json'
      });

      const cacheControl = response.headers.get('Cache-Control');

      headers.set(
        'Cache-Control',
        cacheControl || 'no-store'
      );

      return new Response(JSON.stringify(data), {
        status: 200,
        headers
      });

    } catch (error) {
      console.error('Error consultando YouVersion:', error);

      return Response.json(
        { error: 'Error interno consultando las Biblias' },
        { status: 500 }
      );
    }
  }
};
