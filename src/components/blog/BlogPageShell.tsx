import Heading from "@/components/ui/Heading";
import Tag from "@/components/ui/Tag";
import styles from "./BlogPageShell.module.css";

type BlogPageShellProps = {
  id: string;
  tag: string;
  title: string;
  intro: string;
  searchForm?: React.ReactNode;
  children?: React.ReactNode;
};

export default function BlogPageShell({
  id,
  tag,
  title,
  intro,
  searchForm,
  children,
}: BlogPageShellProps) {
  return (
    <section aria-labelledby={id}>
      <div className="section-title center-align">
        <Tag>{tag}</Tag>
        <Heading id={id}>{title}</Heading>
      </div>
      <p className={styles.intro}>{intro}</p>
      {searchForm ? <div className={styles.search}>{searchForm}</div> : null}
      {children}
    </section>
  );
}
