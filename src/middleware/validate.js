export function validateBody(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json({
        message: "Validation failed",
        detail: parsed.error.flatten(),
      });
    }
    req.body = parsed.data;
    next();
  };
}

export function validateQuery(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(422).json({
        message: "Validation failed",
        detail: parsed.error.flatten(),
      });
    }
    req.query = parsed.data;
    next();
  };
}
