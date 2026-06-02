import { useEffect, useState } from "react";

/**
 *
 * @param {*} segments : {id: string}[]
 * @param {*} customerId?: string
 * @returns [isRender, loading]: [boolean, boolean]
 */
export const useCustomerSegment = ({ segments, customerId, updatedAt }) => {
  const [loading, setLoading] = useState(true);
  const [isRender, setIsRender] = useState(false);

  useEffect(() => {
    async function fetchCustomerSegmentMembership() {
      try {
        let isNew = false;
        if (
          updatedAt &&
          localStorage.getItem("quickOrderFormUpdatedAt") !== updatedAt
        ) {
          isNew = true;
          localStorage.setItem("quickOrderFormUpdatedAt", updatedAt);
        }
        const segmentIds = segments.map((segment) =>
          segment.id.split("/").pop(),
        );
        const response = await fetch(
          `/apps/snap-b2b/customer-segment-membership?customerId=${customerId}&segmentIds=${segmentIds.join(",")}`,
          {
            cache: isNew ? "reload" : "default",
          },
        );
        const { isMember } = await response.json();
        setIsRender(isMember);
      } catch (error) {
        console.error("Snap B2B Customer Segment Membership:", error);
      } finally {
        setLoading(false);
      }
    }

    if (segments?.length > 0) {
      if (customerId) fetchCustomerSegmentMembership();
      else setLoading(false);
    } else {
      setIsRender(true);
      setLoading(false);
    }
  }, []); // eslint-disable-line

  return [isRender, loading];
};
