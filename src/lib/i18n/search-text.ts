export const searchText = (value: string) => value.toLocaleLowerCase("tr")
  .normalize("NFD").replace(/\p{M}/gu, "").replace(/ı/gu, "i").trim();
