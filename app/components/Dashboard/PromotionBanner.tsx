import React from "react";
// Import Swiper styles
import "swiper/css";
import "swiper/css/pagination";
// Import Swiper React components
import { Swiper, SwiperSlide } from "swiper/react";
// import required modules
import { Autoplay, Mousewheel, Pagination } from "swiper/modules";
import { Card, Icon, Link } from "@shopify/polaris";
import { XIcon } from "@shopify/polaris-icons";
import styles from "./styles.module.css";

interface Props {
  onClose: () => void;
}

export default function PromotionBanner(props: Props) {
  return (
    <div className={`${styles.blockPromotionBanner} relative group`}>
      <Card roundedAbove="xs" padding="0">
        <Swiper
          style={
            {
              "--swiper-pagination-color": "#fff9",
            } as React.CSSProperties
          }
          direction={"horizontal"}
          pagination={{
            dynamicBullets: true,
            clickable: true,
          }}
          autoplay={{
            delay: 5000,
            disableOnInteraction: false,
            pauseOnMouseEnter: true,
          }}
          loop={true}
          mousewheel={true}
          modules={[Pagination, Mousewheel, Autoplay]}
          className="mySwiper"
        >
          <SwiperSlide>
            <Link
              url="https://apps.shopify.com/snap-bundle-volume-discount?utm_source=B2B+Inapp+banner&utm_medium=cross+promotion"
              target="_blank"
              removeUnderline={true}
            >
              <img
                className={`${styles.imgPromotionBanner} transition-transform duration-300 hover:scale-[1.01] w-full`}
                src="https://cdn.shopify.com/s/files/1/0584/0954/9901/files/BannerSnapBundle.png?v=1741163746"
                alt="Banner Snap Slide Cart & Cart UpSell App"
                loading="lazy"
              />
            </Link>
            <div className="swiper-lazy-preloader swiper-lazy-preloader-white"></div>
          </SwiperSlide>

          <SwiperSlide>
            <Link
              url="https://apps.shopify.com/snapnoti?utm_source=Snap+B2B+inapp+banner&utm_medium=cross+promotion"
              target="_blank"
              removeUnderline={true}
            >
              <img
                className={`${styles.imgPromotionBanner} transition-transform duration-300 hover:scale-[1.01] w-full`}
                src="https://cdn.shopify.com/s/files/1/0584/0954/9901/files/BannerSnapNoti.png?v=1741687183"
                alt="Banner Snap Noti FOMO Stock Counter App"
                loading="lazy"
              />
            </Link>
            <div className="swiper-lazy-preloader swiper-lazy-preloader-white"></div>
          </SwiperSlide>
        </Swiper>
      </Card>

      <button
        className="invisible group-hover:visible absolute top-2 right-2 p-1 bg-[#fff9] text-[#8a8a8a] backdrop-blur rounded-lg hover:text-[#616161] hover:bg-[#f1f1f1] transition-colors duration-500"
        onClick={props.onClose}
      >
        <Icon source={XIcon} tone="inherit" />
      </button>
    </div>
  );
}
