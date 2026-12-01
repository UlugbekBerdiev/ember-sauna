export type AddressSuggestion = {
  placeId: string;
  label: string;
};

export type StructuredAddress = {
  placeId: string;
  label: string;
  address: string;
  city: string;
  state: string;
  zip: string;
};
