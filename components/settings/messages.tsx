"use client";

import type { Schema } from "@kiflet/api";
import { useState } from "react";

import { Check, Select, TextField } from "@/components/ui/field";
import { Problems, Submit, useForm } from "@/components/ui/form";
import { Columns, Panel } from "@/components/ui/panel";
import type { FormAction, FormState } from "@/lib/form";
import { count } from "@/lib/format/numbers";
import { SettingsHead } from "./head";

type Settings = Schema<"CompanySettings">;
type Preview = Schema<"TextPreview">;

// What a text says for a sample load, and what it costs.
function Sample({ body, language, parts, characters }: Preview) {
  return (
    <div className="mt-2 ml-8.5 max-w-[560px]">
      <p lang={language} className="rounded-panel bg-sunk px-4 py-3 wrap-anywhere">
        {body}
      </p>
      <p className="mt-1 text-sm text-mute">
        {parts} SMS · {count(characters)} characters
      </p>
    </div>
  );
}

// Which texts go to customers and to drivers, and in what language.
export function MessageSettings({
  settings,
  version,
  save,
  base,
  start = {},
}: {
  settings: Settings;
  version?: string;
  save: FormAction;
  base: string;
  start?: FormState;
}) {
  const { state, act, form, busy } = useForm(save, start);
  const { fields = {}, typed, now = {} } = state;
  const saved = typed?.customer_language ?? settings.customer_language;
  const [language, setLanguage] = useState(saved);
  const on = (name: string) =>
    typed ? typed[name] === "on" : settings[name as keyof Settings] === true;
  const check = (name: string) => ({
    // Drawn anew when it was changed meanwhile.
    key: `${name} ${on(name)}`,
    name,
    defaultChecked: on(name),
  });
  const submit = (
    <Submit busy={busy} doing="Saving…">
      Save
    </Submit>
  );
  return (
    <>
      <SettingsHead
        part="settings/messages"
        title="Messages"
        about="What your customers and drivers are told by SMS."
        base={base}
      />
      <form ref={form} action={act} className="flex flex-col gap-4.5">
        <Problems {...state} />
        <input type="hidden" name="version" value={state.version ?? version ?? ""} />
        <Columns
          side={
            <Panel title="Drivers and the office">
              <div className="flex flex-col gap-4">
                <Check
                  {...check("sms_driver_on_assign")}
                  key={check("sms_driver_on_assign").key}
                  label="Text drivers the work they are given"
                  hint={`For those who rarely open the app (${settings.driver_app_url}). It shows new work either way.`}
                />
                <Check
                  {...check("alert_on_delivery")}
                  key={check("alert_on_delivery").key}
                  label="Tell the office about every delivery"
                  hint="An alert that says who received it."
                />
                <TextField
                  name="max_active_per_driver"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={50}
                  required
                  label="Most active shipments for one driver"
                  defaultValue={
                    typed?.max_active_per_driver ?? settings.max_active_per_driver
                  }
                  error={fields.max_active_per_driver}
                  now={now.max_active_per_driver}
                />
                <div>{submit}</div>
              </div>
            </Panel>
          }
        >
          <Panel
            title="Texts to customers"
            about="A customer who answers STOP gets no more of them."
          >
            <Select
              name="customer_language"
              label="Language"
              hint="Their tracking and confirmation pages open in it too, and they can change it there. A text in Amharic has room for fewer letters, so it often counts as two or three."
              className="mb-5 max-w-[560px]"
              defaultValue={saved}
              onChange={({ target }) => setLanguage(target.value)}
              error={fields.customer_language}
              now={
                now.customer_language &&
                settings.languages.find(({ code }) => code === now.customer_language)
                  ?.name
              }
            >
              {settings.languages.map(({ code, name }) => (
                <option key={code} value={code} lang={code}>
                  {name}
                </option>
              ))}
            </Select>
            <fieldset className="flex flex-col gap-5">
              <legend className="mb-2 font-semibold">They are texted</legend>
              {settings.previews
                .filter((preview) => preview.language === language)
                .map((preview) => {
                  const { key, ...props } = check(`sms_on_${preview.text.code}`);
                  return (
                    <div key={key}>
                      <Check {...props} label={preview.text.label} />
                      <Sample {...preview} />
                    </div>
                  );
                })}
            </fieldset>
            <div className="mt-5">{submit}</div>
          </Panel>
        </Columns>
      </form>
    </>
  );
}
