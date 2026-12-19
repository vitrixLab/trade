import { Skeleton } from "../../ui-skeleton";
import styles from "./feed.module.css";

export function CollectionPlaceholders() {
  return Array.from({ length: 3 }, (_, index) => (
    <div key={index} aria-hidden="true" className={`${styles.card} feed-placeholder`}>
      <div className={styles.byline}>
        <Skeleton variant="avatar" width={46} height={46} />
        <div className="flex-1 space-y-2">
          <Skeleton width="46%" />
          <Skeleton width="64%" />
        </div>
        <Skeleton width={44} />
      </div>
      <div className={styles.quote}>
        <Skeleton width="30%" />
        <Skeleton variant="value" width="52%" height={44} />
        <Skeleton className="mt-3" width="20%" />
      </div>
      <div className={styles.times}><Skeleton width="85%" /></div>
      <div className={styles.actions}>
        <Skeleton className="mx-auto my-4" width="55%" />
        <Skeleton className="mx-auto my-4" width="55%" />
        <Skeleton className="mx-auto my-4" width="55%" />
      </div>
    </div>
  ));
}
