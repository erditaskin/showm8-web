import { useOverlayForm } from "./AdminWorkspace";
import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { ImagePlus } from "lucide-react";
import { translations, useLocale } from "../../lib/i18n/locale";

export const MediaUpload = ({ endpoint, label, url, refresh }: {
  endpoint: string; label: string; url?: string; refresh: () => Promise<unknown>;
}) => {
  const copy = translations[useLocale().locale].admin;
  const [file, setFile] = useState<File>();
  const [inputKey, setInputKey] = useState(0);
  const mutation = useMutation({
    mutationFn: async (image: File) => {
      if (image.size > 8 * 1024 * 1024) throw new Error("413");
      const response = await fetch(`/api/v1/admin/${endpoint}`, {
        method: "PUT",
        headers: { "Content-Type": image.type || "application/octet-stream" },
        body: image,
      });
      if (!response.ok) throw new Error(String(response.status));
      return (await response.json() as { url: string }).url;
    },
    onSuccess: async () => {
      setFile(undefined);
      setInputKey((key) => key + 1);
      await refresh();
    },
  });
  useOverlayForm(!!file, mutation.isPending);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (file && !mutation.isPending) mutation.mutate(file);
  };
  const image = mutation.data ?? url;
  const code = mutation.error?.message;
  return <form className="admin-form admin-media-upload" onSubmit={submit}>
    {image && <img className="admin-media-preview" src={image} alt={label} />}
    <div>
      <label>{label}<input key={inputKey} type="file" accept="image/jpeg,image/png,image/webp"
        disabled={mutation.isPending} onChange={(event) => {
          mutation.reset();
          setFile(event.currentTarget.files?.[0]);
        }} /></label>
      <p className="muted">{copy.imageHelp}</p>
      <button className="app-link app-link--secondary" disabled={!file || mutation.isPending}>
        <ImagePlus size={17} aria-hidden="true" />{mutation.isPending ? copy.uploading : copy.upload}
      </button>
      {mutation.isSuccess && <span role="status">{copy.saved}</span>}
      {code && <p role="alert">{code === "413" || code === "415" || code === "422" ? copy.imageHelp : copy.failed}</p>}
    </div>
  </form>;
};
