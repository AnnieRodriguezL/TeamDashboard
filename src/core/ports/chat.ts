export interface TeamChat {
  send(text: string): Promise<void>;
}
