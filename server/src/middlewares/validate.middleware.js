/**
 * Recursively checks an object or array for MongoDB `$` operator keys.
 */
function findDollarOperatorPath(value, currentPath = '') {
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      const found = findDollarOperatorPath(value[i], `${currentPath}[${i}]`);
      if (found) return found;
    }
    return null;
  }

  if (value && typeof value === 'object') {
    for (const [key, nested] of Object.entries(value)) {
      const path = currentPath ? `${currentPath}.${key}` : key;
      if (key.startsWith('$')) {
        return path;
      }
      const found = findDollarOperatorPath(nested, path);
      if (found) return found;
    }
  }

  return null;
}

/**
 * Reusable Zod validation middleware for `body` or `query`.
 * Rejects MongoDB `$` operator injection and returns HTTP 400 with field-level errors.
 */
export function validate(schema, source = 'body') {
  return (req, res, next) => {
    const rawInput = source === 'query' ? req.query : req.body;

    const injectedPath = findDollarOperatorPath(rawInput);
    if (injectedPath) {
      return res.status(400).json({
        success: false,
        message: 'Invalid request payload',
        errors: [
          {
            field: injectedPath,
            message: 'Keys starting with "$" are not permitted',
          },
        ],
      });
    }

    const result = schema.safeParse(rawInput);
    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.length > 0 ? issue.path.join('.') : source,
        message: issue.message,
      }));

      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors,
      });
    }

    if (source === 'query') {
      // Express 5 exposes req.query as a getter; store parsed query on req.validatedQuery
      req.validatedQuery = result.data;
    } else {
      req.body = result.data;
    }

    return next();
  };
}
