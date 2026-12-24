import Image from "next/image";
import { publishers } from "./institutions";
import styles from "./research.module.css";

export function InstitutionMark({ name }: { name:string }) {
  const publisher = publishers[name];
  const initials = publisher?.initials ?? name.slice(0,1);
  return <span className={styles.institutionMark} aria-hidden="true"
    style={{backgroundColor:publisher?.logo ? "white" : publisher?.color ?? "#334155",
      fontSize:initials.length > 3 ? 12 : 15}}>
    {publisher?.logo ? <Image src={publisher.logo} width={40} height={40} alt=""/> : initials}
  </span>;
}
