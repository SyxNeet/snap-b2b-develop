import { useSearchParams } from "@remix-run/react";
import { useEffect, useState } from "react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";

interface Props {
  onSearch: (shop: string) => void;
}

const SearchBar = (props: Props) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [shopDomain, setShopDomain] = useState(searchParams.get("shop") || "");

  const handleSearch = () => {
    setSearchParams({ shop: shopDomain });
    props.onSearch(shopDomain);
  };

  useEffect(() => {
    if (searchParams.get("shop")) {
      props.onSearch(searchParams.get("shop") || "");
    }
  }, []);

  return (
    <div className="flex items-center space-x-2 rounded-lg">
      <Input
        className="flex-1 text-[#fffffff5]"
        placeholder="Enter shopify domain. Eg: myshop.myshopify.com"
        value={shopDomain}
        autoComplete="on"
        onChange={(e) => setShopDomain(e.target.value)}
        onKeyUpCapture={(e) => {
          if (e.key === "Enter") {
            handleSearch();
          }
        }}
      />
      <Button
        className="flex items-center space-x-1 bg-[#fffffff5] text-[#1b1b1b] hover:bg-[#0e1420db] hover:text-[#fffffff5] h-10 w-[100px]"
        onClick={handleSearch}
      >
        <span>Search</span>
      </Button>
    </div>
  );
};

export default SearchBar;
