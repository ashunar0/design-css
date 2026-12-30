export type OfficeValues = {
  name: string;
  address: string;
  phone: string;
};

export type Office = OfficeValues & {
  id: string;
  /** 本社。削除できない */
  head?: boolean;
};
