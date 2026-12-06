import styles from "./Button.module.css";

export default function Button({
  href,
  children,
  type,
  className,
  onClick,
  disabled,
}: {
  href?: string;
  children: React.ReactNode;
  type?: "button" | "submit";
  className?: string;
  onClick?: () => void;
  disabled?: boolean;
}) {
  const cls = `${styles.btn} ${className ?? ""}`.trim();
  if (href)
    return (
      <a href={href} className={cls}>
        {children}
      </a>
    );
  return (
    <button
      type={type ?? "button"}
      className={cls}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}
