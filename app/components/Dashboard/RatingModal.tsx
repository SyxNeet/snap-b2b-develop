import { Modal } from "@shopify/app-bridge-react";
import { lazy, Suspense } from "react";
import starRatingAnimation from "~/src/data/star-rating-animation.json";
import starSmileAnimation from "~/src/data/star-smile-animation.json";
import styles from "~/styles/modal-rating.module.css";

const Lottie = lazy(() => import("lottie-react"));

export default function RatingModal() {
  return (
    <Modal id="modal-rating-snap-b2b" variant="small">
      <div className={styles.blockContentRatingApp}>
        {/* ===Waves Container=== */}
        <div className="flex h-[80px]">
          <svg
            className={styles.wave}
            xmlns="http://www.w3.org/2000/svg"
            xmlnsXlink="http://www.w3.org/1999/xlink"
            viewBox="0 24 150 28"
            preserveAspectRatio="none"
            shapeRendering="auto"
          >
            <defs>
              <path
                id="gentle-wave"
                d="M-160 44c30 0 58-18 88-18s 58 18 88 18 58-18 88-18 58 18 88 18 v44h-352z"
              />
            </defs>
            <g className={styles.parallax}>
              <use
                xlinkHref="#gentle-wave"
                x={48}
                y={0}
                fill="rgba(255,255,255,0.7"
              />
              <use
                xlinkHref="#gentle-wave"
                x={48}
                y={3}
                fill="rgba(255,255,255,0.5)"
              />
              <use
                xlinkHref="#gentle-wave"
                x={48}
                y={5}
                fill="rgba(255,255,255,0.3)"
              />
              <use xlinkHref="#gentle-wave" x={48} y={7} fill="#fff" />
            </g>
          </svg>
        </div>

        <div className="flex p-4 bg-white absolute z-10 w-[100px] h-[100px] rounded-full border border-[#F2CA50] top-[60%] left-[50%] translate-x-[-50%] translate-y-[-50%]">
          <Suspense fallback={<p>Loading...</p>}>
            <Lottie
              animationData={starSmileAnimation}
              loop={true}
              autoplay={true}
            />
          </Suspense>
        </div>
      </div>

      <div className="relative h-40vh flex flex-col justify-center items-center gap-6 text-center bg-white max-w-[80%] py-8 overflow-hidden m-auto">
        <p className="text-[16px]">Branding has been successfully removed!</p>

        <div className="max-w-[180px] mt-2 mb-2">
          <Suspense fallback={<p>Loading...</p>}>
            <Lottie
              animationData={starRatingAnimation}
              loop={true}
              autoplay={true}
            />
          </Suspense>
        </div>

        <button
          className="text-[16px] text-white font-medium bg-gradient-to-r from-[#29845A] to-[#449a73] hover:from-[#449a73] hover:to-[#29845A] w-full p-3 rounded-[50px] shadow-sm"
          onClick={() => {
            window.open(
              "https://apps.shopify.com/snap-b2b#modal-show=WriteReviewModal",
              "_blank",
            );
          }}
        >
          Write a review
        </button>

        <button
          className="text-[14px] text-[#949494] hover:text-[#696969] hover:underline"
          onClick={() => {
            shopify.modal.hide("modal-rating-snap-b2b");
            const Beacon = (window as any).Beacon;
            Beacon("open");
          }}
        >
          Contact us if you have questions!
        </button>
      </div>
    </Modal>
  );
}
