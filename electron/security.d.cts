declare const security: {
  productionCsp: string;
  allowedExternalUrl(value: unknown): string | null;
};
export = security;
