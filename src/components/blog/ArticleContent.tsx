import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import styles from "./ArticleContent.module.css";

export default function ArticleContent({ content }: { content: string }) {
  return (
    <div className={styles.content}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
