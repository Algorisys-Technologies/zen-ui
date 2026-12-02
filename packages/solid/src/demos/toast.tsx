import { Toaster, toast } from "../components/toast/toaster";
import { Button } from "../components/button/button";
import { DemoPage, DemoSection } from "./demo-helpers";

const NewToastDemo = () => (
  <DemoPage
    title="Toast"
    description="Transient notifications via solid-toast (port of react-hot-toast)."
  >
    <Toaster />
    <DemoSection
      title="Variants"
      codeTitle="Mount <Toaster /> once, then call toast() from anywhere"
      codeDescription="solid-toast exposes variants as methods on toast() rather than a variant prop. Per-call options (duration, position…) go in the second argument."
      code={`import { Toaster, toast } from "@algorisys/zen-ui-solid";

// Mount the Toaster once, near the root of your app:
<Toaster />

<Button onClick={() => toast("Saved")}>Default</Button>
<Button color="success" onClick={() => toast.success("Profile updated")}>
  Success
</Button>
<Button color="error" onClick={() => toast.error("Couldn't save")}>
  Error
</Button>
<Button
  variant="outline"
  onClick={() => toast.loading("Working on it…", { duration: 2500 })}
>
  Loading
</Button>`}
    >
      <Button onClick={() => toast("Saved")}>Default</Button>
      <Button color="success" onClick={() => toast.success("Profile updated")}>Success</Button>
      <Button color="error" onClick={() => toast.error("Couldn't save")}>Error</Button>
      <Button variant="outline" onClick={() => toast.loading("Working on it…", { duration: 2500 })}>
        Loading
      </Button>
    </DemoSection>
    <DemoSection
      title="Replace, promise, dismiss"
      codeTitle="toast.loading · toast.success({ id }) · toast.promise · toast.dismiss"
      codeDescription="loading stays until you replace it: pass its id to success or error and that toast changes in place. promise does that for you when a promise settles. Every toast has a close button; dismiss closes one from code, or all of them with no id."
      code={`const id = toast.loading("Uploading…");
// later, the same toast becomes the result:
toast.success("Uploaded", { id });

toast.promise(save(), {
  loading: "Saving…",
  success: "Saved",
  error: (err) => \`Couldn't save: \${err.message}\`,
});

toast.dismiss(id);   // one
toast.dismiss();     // all`}
    >
      <Button
        variant="outline"
        onClick={() => {
          const id = toast.loading("Uploading…");
          setTimeout(() => toast.success("Uploaded", { id }), 1500);
        }}
      >
        Loading, then done
      </Button>
      <Button
        variant="outline"
        onClick={() =>
          toast.promise(new Promise((resolve) => setTimeout(resolve, 1500)), {
            loading: "Saving…",
            success: "Saved",
            error: "Couldn't save",
          })
        }
      >
        Promise
      </Button>
      <Button variant="ghost" onClick={() => toast.dismiss()}>Dismiss all</Button>
    </DemoSection>
  </DemoPage>
);

export default NewToastDemo;
