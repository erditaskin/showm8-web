import { useBootstrap } from "../api/bootstrap";
import { useLocale } from "../i18n/locale";

export const PreviewHeading = ({ title }: { title: string }) => {
  const { enabled } = useBootstrap();
  const { socialTr } = useLocale();
  return (
    <div className="home-heading">
      <h1>{title}</h1>
      {!enabled && <p>{socialTr.preview}</p>}
    </div>
  );
};
