declare module "*.css";

declare global {
  interface Window {
    shopify?: {
      toast: {
        show: (message: string, options?: { isError?: boolean }) => void;
      };
      saveBar: {
        hide: (id: string) => void;
      };
    };
  }

  const shopify: Window['shopify'];
}
