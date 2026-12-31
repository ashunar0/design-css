/** @jsxImportSource hono/jsx */
// packages/react/src/components/file-upload/file-upload.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import { Dynamic } from "../../../lib/state";
import { createContext, useContext, useId, useLayoutEffect, useRef } from "hono/jsx";
import { useEffect } from "../../../lib/effects";
import type { ComponentProps, DragEvent, ReactNode, RefObject, SyntheticEvent } from "../../../jsx";
import {
  read,
  useComputed,
  useValue,
  useWatch,
  useWatchAll,
  type MaybeSignal,
} from "../../../lib/state";
import { useFormReset } from "../../../lib/use-form-reset";
import { Button, type ButtonProps } from "../button";
import { useFieldControlProps } from "../field-context";
import { Icon } from "../icon";
import { IconButton } from "../icon-button";
import {
  acceptDrag,
  displayName,
  formatFileSize,
  hasLeft,
  preventFileNavigation,
  readDrop,
  selectFiles,
  writeFiles,
  type FileError,
  type FileRules,
  type RejectedFile,
} from "@design-css/core/internal";

// 標準の <input type="file"> を、見えないようにして「ファイルを選択」に重ねる。名前・必須・エラー・フォーカス・送信は
// 標準の入力欄が受け持つ。ファイルの判定とドロップは file-upload-behavior.ts
export type { FileError, RejectedFile };

type Files = { acceptedFiles: File[]; rejectedFiles: RejectedFile[] };

/** 標準の入力欄に渡すもの。ほかの属性は、囲む <div> に付く */
type ControlProps = Pick<
  ComponentProps<"input">,
  "id" | "name" | "form" | "aria-label" | "aria-labelledby" | "aria-describedby" | "aria-invalid"
> & {
  required?: MaybeSignal<boolean | undefined>;
  disabled?: MaybeSignal<boolean | undefined>;
  invalid?: MaybeSignal<boolean | undefined>;
};

type FileUploadContextValue = {
  acceptedFiles: () => File[];
  rejectedFiles: () => RejectedFile[];
  rules: FileRules;
  control: ReturnType<typeof useFieldControlProps<ControlProps>>;
  disabled: () => boolean | undefined;
  inputRef: RefObject<HTMLInputElement | null>;
  addFiles: (files: File[]) => void;
  deleteFile: (file: File) => void;
  clearFiles: () => void;
};

const FileUploadContext = createContext<FileUploadContextValue | null>(null);

function useFileUpload() {
  const context = useContext(FileUploadContext);
  if (!context) throw new Error("FileUpload の部品は FileUpload.Root の中に置く");
  return context;
}

type RootProps = Omit<ComponentProps<"div">, keyof ControlProps> &
  ControlProps &
  Partial<FileRules> & {
    /** 選択中のファイル。指定すると、使う側が値を持つ */
    acceptedFiles?: MaybeSignal<File[] | undefined>;
    onFileChange?: (details: Files) => void;
  };

function Root({
  accept,
  maxFiles = 1,
  maxFileSize = Infinity,
  acceptedFiles: acceptedProp,
  onFileChange,
  id,
  name,
  form,
  required,
  disabled: disabledProp,
  invalid,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  "aria-describedby": ariaDescribedby,
  "aria-invalid": ariaInvalid,
  ...props
}: RootProps) {
  const generatedId = useId();
  const control = useFieldControlProps<ControlProps>({
    id,
    name,
    form,
    required,
    disabled: disabledProp,
    invalid,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledby,
    "aria-describedby": ariaDescribedby,
    "aria-invalid": ariaInvalid,
  });
  const inputRef = useRef<HTMLInputElement>(null);
  const disabled = useComputed(() => read(control.disabled));
  const [ownFiles, setOwnFiles] = useValue<File[]>([]);
  const [rejectedFiles, setRejected] = useValue<RejectedFile[]>([]);
  const acceptedFiles = useComputed(() => read(acceptedProp) ?? ownFiles());
  const rules = { accept, maxFiles, maxFileSize };

  useEffect(() => preventFileNavigation(), []);

  const change = (accepted: File[], rejected: RejectedFile[]) => {
    setOwnFiles(accepted);
    setRejected(rejected);
    onFileChange?.({ acceptedFiles: accepted, rejectedFiles: rejected });
  };
  const addFiles = (added: File[]) => {
    if (disabled() || added.length === 0) return;
    const next = selectFiles(added, acceptedFiles(), rules);
    change(next.accepted, next.rejected);
  };
  const deleteFile = (file: File) =>
    change(
      acceptedFiles().filter((other) => other !== file),
      rejectedFiles().filter((other) => other.file !== file),
    );
  const clearFiles = () => {
    if (acceptedFiles().length || rejectedFiles().length) change([], []);
  };

  const sync = () => {
    if (inputRef.current) writeFiles(inputRef.current, acceptedFiles());
  };
  useWatch(acceptedFiles, sync);
  useFormReset(() => inputRef.current, clearFiles);
  // <form action> の送信が終わると、React が入力欄を空にする。失敗したときに選び直さなくてよいように、元に戻す
  useFormReset(() => inputRef.current, sync, { formAction: true });

  return (
    <FileUploadContext.Provider
      value={{
        acceptedFiles,
        rejectedFiles,
        rules,
        control: { ...control, id: control.id ?? generatedId },
        disabled,
        inputRef,
        addFiles,
        deleteFile,
        clearFiles,
      }}
    >
      <div {...props} data-scope="file-upload" data-part="root" />
    </FileUploadContext.Provider>
  );
}

/** ファイルをドロップできる場所。キーボードでは使えないので、中に Trigger を置く */
function Dropzone({ onDragOver, onDragLeave, onDrop, ...props }: ComponentProps<"div">) {
  const { control, disabled, addFiles } = useFileUpload();
  const [dragging, setDragging] = useValue(false);
  const isInvalid = () => read(control.invalid) || String(read(control["aria-invalid"])) === "true";
  return (
    <div
      {...props}
      onDragOver={(event: DragEvent<HTMLDivElement>) => {
        onDragOver?.(event);
        if (!disabled() && acceptDrag(event)) setDragging(true);
      }}
      onDragLeave={(event: DragEvent<HTMLDivElement>) => {
        onDragLeave?.(event);
        if (hasLeft(event, (event.currentTarget as HTMLDivElement))) setDragging(false);
      }}
      onDrop={(event: DragEvent<HTMLDivElement>) => {
        onDrop?.(event);
        setDragging(false);
        if (!disabled()) addFiles(readDrop(event));
      }}
      data-dragging={computed(() => dragging() && !disabled() ? "" : undefined)}
      data-invalid={computed(() => isInvalid() ? "" : undefined)}
      data-disabled={computed(() => disabled() ? "" : undefined)}
      data-scope="file-upload"
      data-part="dropzone"
    />
  );
}

type TriggerProps = Pick<
  ButtonProps,
  "tone" | "emphasis" | "size" | "class" | "style" | "children"
>;

/** ファイルを選択する画面を開く。必ず 1 つ置く。見た目は Button で、フォーカスは重ねた標準の入力欄に当たる */
function Trigger({
  children = "ファイルを選択",
  emphasis = "outline",
  size = "sm",
  ...props
}: TriggerProps) {
  const { acceptedFiles, rules, control, disabled, inputRef, addFiles } = useFileUpload();
  const { invalid, "aria-invalid": ariaInvalid, ...inputProps } = control;

  // 画面を閉じただけなら、開くときに空にした分を戻す。React の onCancel は、入力欄には届かない
  // Hono の useEffect は次のフレームまで登録されないので、useLayoutEffect を使う
  useLayoutEffect(() => {
    const input = inputRef.current!;
    const restore = () => writeFiles(input, acceptedFiles());
    input.addEventListener("cancel", restore);
    return () => input.removeEventListener("cancel", restore);
  }, [acceptedFiles, inputRef]);

  return (
    <span data-scope="file-upload" data-part="trigger">
      <input
        {...inputProps}
        aria-invalid={computed(() => read(invalid) ? "true" : read(ariaInvalid))}
        ref={inputRef}
        type="file"
        accept={rules.accept}
        multiple={rules.maxFiles > 1}
        onClick={(event) => {
          // 空にしないと、直して保存し直した同じ名前のファイルを選択しても、change が発生しない
          (event.currentTarget as HTMLElementTagNameMap["input"]).value = "";
        }}
        onChange={(event) => {
          const input = (event.currentTarget as HTMLElementTagNameMap["input"]);
          const added = [...(input.files ?? [])];
          // 受け付けないファイルが送信されないように、先に元に戻す。受け付けた分は Root が書き込む
          writeFiles(input, acceptedFiles());
          addFiles(added);
        }}
        data-scope="file-upload"
        data-part="hidden-input"
      />
      <Button {...props} emphasis={emphasis} size={size} disabled={computed(() => disabled())} asChild>
        <label for={control.id}>{children}</label>
      </Button>
    </span>
  );
}

function Preview({ file }: { file: File }) {
  const ref = useRef<HTMLImageElement>(null);
  // URL は、取り消すまでファイルをメモリに残す
  useEffect(() => {
    const image = ref.current!;
    const url = URL.createObjectURL(file);
    image.src = url;
    image.hidden = false;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return (
    <img
      ref={ref}
      // 名前を隣に表示しているので、読み上げない
      alt=""
      // HEIC など、ブラウザが表示できない画像
      onError={(event: SyntheticEvent<HTMLImageElement>) => {
        (event.currentTarget as HTMLImageElement).hidden = true;
      }}
      data-scope="file-upload"
      data-part="item-preview-image"
    />
  );
}

function Item({ file, errors }: { file: File; errors?: ReactNode }) {
  const { disabled, deleteFile } = useFileUpload();
  const name = displayName(file);
  return (
    <li data-type={errors ? "rejected" : "accepted"} data-scope="file-upload" data-part="item">
      {!errors && file.type.startsWith("image/") && <Preview file={file} />}
      <div data-scope="file-upload" data-part="item-text">
        <span data-scope="file-upload" data-part="item-name">
          {name}
        </span>
        <span data-scope="file-upload" data-part="item-size-text">
          {errors ?? formatFileSize(file.size)}
        </span>
      </div>
      <IconButton
        label={`${name} を削除`}
        size="xs"
        disabled={computed(() => disabled())}
        onClick={() => deleteFile(file)}
      >
        <Icon>
          {/* Lucide の X と同じ形 */}
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width={2}
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </Icon>
      </IconButton>
    </li>
  );
}

type FileListProps = Omit<ComponentProps<"div">, "children" | "ref"> & {
  /** 受け付けない理由の文を変える */
  formatError?: (error: FileError, file: File) => ReactNode;
};

/** 選択中のファイルと、受け付けなかったファイルの一覧 */
function FileList({ formatError, onClickCapture, ...props }: FileListProps) {
  const { acceptedFiles, rejectedFiles, rules, inputRef } = useFileUpload();
  const ref = useRef<HTMLDivElement>(null);
  const pressed = useRef<{ button: Element; index: number } | null>(null);
  const buttons = () => [...ref.current!.querySelectorAll("button")];

  // 削除すると、押したボタンがなくなってフォーカスが失われるので、次（なければ前）の削除ボタンか、選択のボタンに移す
  useWatchAll(
    () => [acceptedFiles(), rejectedFiles()],
    () => {
      if (!pressed.current || pressed.current.button.isConnected) return;
      const { index } = pressed.current;
      pressed.current = null;
      const active = document.activeElement;
      if (active && active !== document.body) return;
      const rest = buttons();
      (rest[index] ?? rest.at(-1) ?? inputRef.current)?.focus();
    },
  );

  const texts: Record<FileError, string> = {
    FILE_INVALID_TYPE: "この形式のファイルは選択できません。",
    FILE_TOO_LARGE: `上限の ${formatFileSize(rules.maxFileSize)} を超えています。`,
    FILE_EXISTS: "同じファイルを選択済みです。",
    TOO_MANY_FILES: `選択できるファイルは ${rules.maxFiles} 件までです。`,
  };
  return (
    <div
      {...props}
      ref={ref}
      onClickCapture={(event) => {
        onClickCapture?.(event);
        const button = (event.target as Element).closest("button");
        if (button) pressed.current = { button, index: buttons().indexOf(button) };
      }}
      data-empty={computed(() => acceptedFiles().length + rejectedFiles().length === 0 ? "" : undefined)}
      data-scope="file-upload"
      data-part="file-list"
    >
      <Dynamic>{() => acceptedFiles().length > 0 && (
        <ul
          // Safari は、印を消した一覧を、一覧として読み上げない
          role="list"
          data-scope="file-upload"
          data-part="item-group"
        >
          {acceptedFiles().map((file) => (
            <Item key={`${file.name}-${file.size}-${file.lastModified}`} file={file} />
          ))}
        </ul>
      )}</Dynamic>
      {/* 理由を読み上げるために、受け付けなかったファイルがない間も置いておく */}
      <div aria-live="polite" data-scope="file-upload" data-part="rejected">
        <Dynamic>{() => rejectedFiles().length > 0 && (
          <ul role="list" data-scope="file-upload" data-part="item-group">
            {rejectedFiles().map(({ file, errors }, index) => (
              <Item
                key={`${file.name}-${file.size}-${file.lastModified}-${index}`}
                file={file}
                errors={errors.map((error) => (
                  <span key={error}>{formatError?.(error, file) ?? texts[error]}</span>
                ))}
              />
            ))}
          </ul>
        )}</Dynamic>
      </div>
    </div>
  );
}

/** 選択中のファイルを読む。画像を並べるなど、一覧を自分で作る場合に使う */
function Context({
  children,
}: {
  children: (
    context: Files & Pick<FileUploadContextValue, "deleteFile" | "clearFiles">,
  ) => ReactNode;
}) {
  const { acceptedFiles, rejectedFiles, deleteFile, clearFiles } = useFileUpload();
  return children({
    acceptedFiles: acceptedFiles(),
    rejectedFiles: rejectedFiles(),
    deleteFile,
    clearFiles,
  });
}

export type FileUploadProps = Omit<RootProps, "children"> &
  Pick<FileListProps, "formatError"> & {
    /** ドロップする場所の文 */
    dropzoneText?: ReactNode;
    /** 選択のボタンの文 */
    triggerText?: ReactNode;
  };

/** 標準の形の FileUpload。一覧の作りや並べ方を変える場合は、FileUpload.Root から組み立てる */
function StandardFileUpload({
  dropzoneText = "ここにファイルをドロップ",
  triggerText,
  formatError,
  ...props
}: FileUploadProps) {
  return (
    <Root {...props}>
      <Dropzone>
        <span data-scope="file-upload" data-part="dropzone-text">
          {dropzoneText}
        </span>
        <Trigger>{triggerText}</Trigger>
      </Dropzone>
      <FileList formatError={formatError} />
    </Root>
  );
}

export const FileUpload = /* @__PURE__ */ Object.assign(StandardFileUpload, {
  Root,
  Dropzone,
  Trigger,
  FileList,
  Context,
});
