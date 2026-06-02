import { useLocation } from "@remix-run/react";
import { Helmet } from "react-helmet";

const Helpscount = () => {
  const location = useLocation();
  return (
    <Helmet>
      <script type="text/javascript">{`!function(e,t,n){function a(){var e=t.getElementsByTagName("script")[0],n=t.createElement("script");n.type="text/javascript",n.async=!0,n.src="https://beacon-v2.helpscout.net",e.parentNode.insertBefore(n,e)}if(e.Beacon=n=function(t,n,a){e.Beacon.readyQueue.push({method:t,options:n,data:a})},n.readyQueue=[],"complete"===t.readyState)return a();e.attachEvent?e.attachEvent("onload",a):e.addEventListener("load",a,!1)}(window,document,window.Beacon||function(){});`}</script>
      <script type="text/javascript">{`window.Beacon('init', '65d97b7b-ed0d-4168-9f6d-cd8b7c140e18')`}</script>
      <title>
        App: SnapB2b, page{" "}
        {location.pathname
          .slice(5)
          .replaceAll("/", " --> ")
          .replaceAll("-", " ") || "home page"}
      </title>
    </Helmet>
  );
};

export default Helpscount;
