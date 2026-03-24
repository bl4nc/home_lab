export type Application = {
  id: number;
  name: string;
  iconUrl: string | null;
  localUrl: string | null;
  externalUrl: string | null;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
};
