import { AppLink } from "../ui/AppLink";

export const Brand = () => (
  <AppLink href="/" className="wordmark" aria-label="Showm8">
    <span className="brand-mark" aria-hidden="true"><span /></span>
    <span className="brand-name">showm<b>8</b></span>
  </AppLink>
);
