/**
 * Minimalistic Web Framework - L910 Framework
 * A custom Express-like framework for Node.js
 */

const http = require('http');
const EventEmitter = require('events');
const fs = require('fs');
const path = require('path');

class L910Framework extends EventEmitter {
  constructor() {
    super();
    this.routes = {
      GET: {},
      POST: {},
      PUT: {},
      PATCH: {},
      DELETE: {}
    };
    this.middlewares = [];
    this.server = null;
  }

  /**
   * Create HTTP server
   */
  createServer() {
    this.server = http.createServer(async (req, res) => {
      // Create request and response objects
      const request = this._createRequestObject(req);
      const response = this._createResponseObject(res);

      // Parse query string
      request.query = this._parseQuery(request.url);

      // Parse URL and extract params
      const { pathname, params } = this._parseUrl(request.url);
      request.pathname = pathname;
      request.params = params;

      // Set default headers
      res.setHeader('Content-Type', 'application/json');

      try {
        // Execute global middlewares
        await this._executeMiddlewares(request, response, req);

        // If response already sent, don't process route
        if (response.writableEnded) {
          return;
        }

        // Find and execute route handler
        const method = request.method.toUpperCase();
        const route = this.routes[method]?.[pathname];

        if (route) {
          request.params = { ...request.params, ...route.params };
          await route.handler(request, response);
        } else {
          // Check for parameterized routes
          const matchedRoute = this._findMatchingRoute(method, pathname);
          if (matchedRoute) {
            request.params = { ...matchedRoute.params, ...request.params };
            await matchedRoute.handler(request, response);
          } else {
            response.status(404).json({ error: 'Not Found' });
          }
        }
      } catch (error) {
        this._handleError(error, req, res);
      }
    });

    return this.server;
  }

  /**
   * Parse URL and extract params
   */
  _parseUrl(url) {
    const [pathname, queryString] = url.split('?');
    const params = {};

    // Check each route for parameter matching
    const method = 'GET'; // Placeholder, will be set properly in handler
    
    return { pathname: pathname || '/', params };
  }

  /**
   * Find matching route with params
   */
  _findMatchingRoute(method, pathname) {
    const routes = this.routes[method] || {};
    
    for (const routePath in routes) {
      const routeParts = routePath.split('/').filter(Boolean);
      const pathnameParts = pathname.split('/').filter(Boolean);
      
      if (routeParts.length !== pathnameParts.length) {
        continue;
      }

      const extractedParams = {};
      let match = true;

      for (let i = 0; i < routeParts.length; i++) {
        if (routeParts[i].startsWith(':')) {
          // This is a parameter
          extractedParams[routeParts[i].substring(1)] = pathnameParts[i];
        } else if (routeParts[i] !== pathnameParts[i]) {
          match = false;
          break;
        }
      }

      if (match) {
        return { handler: routes[routePath].handler, params: extractedParams };
      }
    }

    return null;
  }

  /**
   * Parse query string
   */
  _parseQuery(url) {
    const queryString = url.split('?')[1] || '';
    const query = {};
    
    if (queryString) {
      const params = queryString.split('&');
      for (const param of params) {
        const [key, value] = param.split('=');
        if (key) {
          query[decodeURIComponent(key)] = decodeURIComponent(value || '');
        }
      }
    }
    
    return query;
  }

  /**
   * Create request object
   */
  _createRequestObject(req) {
    return {
      method: req.method,
      url: req.url,
      headers: req.headers,
      body: {},
      params: {},
      query: {},
      socket: req.socket
    };
  }

  /**
   * Create response object
   */
  _createResponseObject(res) {
    const response = {
      _res: res,
      statusCode: 200,
      writableEnded: false,

      status(code) {
        this.statusCode = code;
        return this;
      },

      send(data) {
        if (typeof data === 'object' && data !== null) {
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(data));
        } else {
          res.setHeader('Content-Type', 'text/plain');
          res.end(String(data));
        }
        this.writableEnded = true;
        return this;
      },

      json(data) {
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(data));
        this.writableEnded = true;
        return this;
      },

      setHeader(name, value) {
        res.setHeader(name, value);
        return this;
      },

      end(data) {
        if (data) {
          res.end(data);
        } else {
          res.end();
        }
        this.writableEnded = true;
        return this;
      }
    };

    return response;
  }

  /**
   * Execute middlewares
   */
  async _executeMiddlewares(req, res, httpReq) {
    for (const middleware of this.middlewares) {
      await new Promise((resolve) => {
        middleware(req, res, resolve, httpReq);
      });
      
      if (res.writableEnded) {
        break;
      }
    }
  }

  /**
   * Handle errors
   */
  _handleError(error, req, res) {
    console.error('Error:', error);
    res.statusCode = error.statusCode || 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ 
      error: error.message || 'Internal Server Error',
      status: res.statusCode
    }));
  }

  /**
   * Register middleware
   */
  use(middleware) {
    this.middlewares.push(middleware);
    return this;
  }

  /**
   * Register GET route
   */
  get(path, handler) {
    this.routes.GET[path] = { handler, params: {} };
    return this;
  }

  /**
   * Register POST route
   */
  post(path, handler) {
    this.routes.POST[path] = { handler, params: {} };
    return this;
  }

  /**
   * Register PUT route
   */
  put(path, handler) {
    this.routes.PUT[path] = { handler, params: {} };
    return this;
  }

  /**
   * Register PATCH route
   */
  patch(path, handler) {
    this.routes.PATCH[path] = { handler, params: {} };
    return this;
  }

  /**
   * Register DELETE route
   */
  delete(path, handler) {
    this.routes.DELETE[path] = { handler, params: {} };
    return this;
  }

  /**
   * Start server
   */
  listen(port, callback) {
    if (!this.server) {
      this.createServer();
    }

    this.server.listen(port, () => {
      console.log(`Server is running on port ${port}`);
      if (callback) {
        callback();
      }
    });

    return this.server;
  }
}

// Body parser middleware
function bodyParser(req, res, next, httpReq) {
  let body = '';
  
  httpReq.on('data', chunk => {
    body += chunk.toString();
  });

  httpReq.on('end', () => {
    if (body) {
      try {
        req.body = JSON.parse(body);
      } catch (e) {
        // Try URL encoded
        const params = new URLSearchParams(body);
        req.body = Object.fromEntries(params);
      }
    } else {
      req.body = {};
    }
    next();
  });
}

// Export the framework
module.exports = { L910Framework, bodyParser };
