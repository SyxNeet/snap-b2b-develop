export type IPublicLanguagues = {
  name: string;
  primary: boolean;
  locale: string;
};

export const findStorePublicLanguages = async (admin: any): Promise<IPublicLanguagues[] | null> => {
  try {
      const response = await admin.graphql(`
      {
          shopLocales(published: true) {
              name
              primary
              locale
          }
      }
  `);

      const responseJson = await response.json();

      const shopLocales = responseJson.data.shopLocales;

      return shopLocales;
  } catch (error) {
      console.log(error);
      return null;
  }
};