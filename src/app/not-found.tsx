import Button from "@/components/ui/Button";

import styles from "./NotFound.module.css";

export default function NotFound() {
  return (
    <div className={styles.page}>
      <h1>
        <span>404 </span>
        Not Found
      </h1>
      <p>The page you are looking for does not exist or has been moved.</p>
      <Button href="/">Back to Home</Button>
    </div>
  );
}
