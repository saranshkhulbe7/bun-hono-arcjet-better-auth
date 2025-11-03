export const nonNegativeIntValidator = {
  validator: (v: number) => Number.isInteger(v) && v >= 0,
  message: '{PATH} must be a non-negative integer',
};

export const positiveIntValidator = {
  validator: (v: number) => Number.isInteger(v) && v > 0,
  message: '{PATH} must be a positive integer',
};
