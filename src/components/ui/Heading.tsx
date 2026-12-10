import styles from "./Heading.module.css";

export default function Heading({
  id,
  children,
}: {
  id?: string;
  children: React.ReactNode;
}) {
  return (
    <h2 id={id} className={styles.heading}>
      {children}
    </h2>
  );
}
