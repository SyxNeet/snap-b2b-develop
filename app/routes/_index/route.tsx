import type { LoaderFunctionArgs } from "@remix-run/node";
import { json, redirect } from "@remix-run/node";
import { Form, useLoaderData } from "@remix-run/react";
import { login } from "../../services/shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url);

  if (url.searchParams.get("shop")) {
    throw redirect(`/app?${url.searchParams.toString()}`);
  }

  return json({ showForm: Boolean(login) });
};

export default function App() {
  const { showForm } = useLoaderData<typeof loader>();

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-100">
      <div className="bg-white p-8 rounded-lg shadow-md max-w-lg w-full">
        <h1 className="text-2xl font-bold mb-4">Welcome to Snap B2B</h1>
        <p className="text-gray-700 mb-6">
          Log in to your Shopify store to start using Snap B2B.
        </p>
        {showForm && (
          <Form className="space-y-4" method="post" action="/auth/login">
            <label className="block">
              <span className="text-gray-700">Shop domain</span>
              <input
                className="mt-1 block w-full rounded-md shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50 outline-dotted"
                type="text"
                name="shop"
              />
              <span className="text-gray-500 text-sm">
                e.g: my-shop-domain.myshopify.com
              </span>
            </label>
            <button
              className="w-full bg-blue-500 text-white py-2 rounded-md hover:bg-blue-600"
              type="submit"
            >
              Log in
            </button>
          </Form>
        )}
        <ul className="mt-6 space-y-2 text-gray-700">
          <li>
            <strong>Product feature</strong>. Some detail about your feature and
            its benefit to your customer.
          </li>
          <li>
            <strong>Product feature</strong>. Some detail about your feature and
            its benefit to your customer.
          </li>
          <li>
            <strong>Product feature</strong>. Some detail about your feature and
            its benefit to your customer.
          </li>
        </ul>
      </div>
    </div>
  );
}
