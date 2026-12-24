import { Skeleton } from "../../ui-skeleton";
import styles from "./feed.module.css";

export const pageSize = 4;

export function CollectionPlaceholders() {
  return Array.from({ length: pageSize }, (_, index) => (
    <div key={index} aria-hidden="true" className={`${styles.card} feed-placeholder`}>
      <div className={styles.byline}>
        <Skeleton variant="avatar" className={styles.avatar} />
        <div className="flex min-h-[46px] flex-1 flex-col justify-center gap-2">
          <Skeleton width="46%" />
          <Skeleton width="64%" />
        </div>
        <Skeleton width={44} />
      </div>
      <div className={styles.quote}>
        <div className="flex h-5 items-center"><Skeleton width="30%" /></div>
        <div className={styles.price}>
          <p className="flex min-h-[1.5em] w-1/2 items-center"><Skeleton width="95%" height=".85em" /></p>
          <div className={styles.pnl + " min-h-[54px] w-[38%] gap-1 py-1"}>
            <Skeleton width="80%"/><Skeleton width="62%"/><Skeleton width="42%"/>
          </div>
        </div>
        <div className="flex h-5 items-center"><Skeleton width="22%" /></div>
      </div>
      <div className={styles.times}>
        <p className={styles.activity + " items-center"}><Skeleton width="44%" height="1.5em"/><Skeleton width="38%"/></p>
        {[0,1].map(i=><p key={i} className="min-h-[1.5em] items-center"><Skeleton width="25%"/><Skeleton width="48%"/></p>)}
      </div>
      <div className={styles.actions}>
        <Skeleton className="mx-auto my-4" width="55%" />
        <Skeleton className="mx-auto my-4" width="55%" />
        <Skeleton className="mx-auto my-4" width="55%" />
      </div>
    </div>
  ));
}
