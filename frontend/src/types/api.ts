export interface ApiErrorEnvelope {
  detail: {
    code: string;
    message_fa: string;
    fields?: string[];
  };
}

export interface RequestState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}
