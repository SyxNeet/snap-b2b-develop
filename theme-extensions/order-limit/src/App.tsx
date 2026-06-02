import { Icon } from "@iconify/react";
import { useEffect } from "react";
import MessagePreview from "../components/MessagePreview";

interface AppProps {
  orderLimit: any;
}

function App({ orderLimit }: AppProps) {
  useEffect(() => {}, []);

  return (
    <MessagePreview
      backgroundColor={orderLimit.backgroundColor}
      textColor={orderLimit.textColor}
      textSize={orderLimit.textSize}
      message={orderLimit.warningMessage}
      limitValue={orderLimit.limitValue}
      limitType={orderLimit.limitType}
      icon={<Icon icon={orderLimit.warningIcon} />}
      padding={8}
    />
  );
}

export default App;
