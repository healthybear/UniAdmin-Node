export interface BusinessErrorOptions {
  code: number;
  message: string;
  details?: any;
}

export interface ErrorDetails {
  [key: string]: string | string[];
}
