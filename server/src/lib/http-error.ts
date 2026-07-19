// Erreur HTTP applicative : porte un statut et un code optionnel.

export class HttpError extends Error {
  status: number;
  code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
  }
}

export const notFound = (message = 'Ressource introuvable.', code?: string) =>
  new HttpError(404, message, code);

export const unauthorized = (message = 'Non authentifié.', code?: string) =>
  new HttpError(401, message, code);

export const forbidden = (message = 'Accès interdit.', code?: string) =>
  new HttpError(403, message, code);

export const conflict = (message = 'Conflit.', code?: string) =>
  new HttpError(409, message, code);

export const unprocessable = (
  message = 'Règle métier violée.',
  code?: string,
) => new HttpError(422, message, code);
