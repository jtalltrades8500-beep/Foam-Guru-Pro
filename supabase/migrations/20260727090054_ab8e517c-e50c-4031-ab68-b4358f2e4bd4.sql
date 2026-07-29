
CREATE TABLE public.company_state (
  id text PRIMARY KEY,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid
);

GRANT SELECT, INSERT, UPDATE ON public.company_state TO authenticated;
GRANT ALL ON public.company_state TO service_role;

ALTER TABLE public.company_state ENABLE ROW LEVEL SECURITY;

CREATE POLICY "authenticated read company state"
  ON public.company_state FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "authenticated write company state"
  ON public.company_state FOR INSERT
  TO authenticated WITH CHECK (true);

CREATE POLICY "authenticated update company state"
  ON public.company_state FOR UPDATE
  TO authenticated USING (true) WITH CHECK (true);

INSERT INTO public.company_state (id, data) VALUES ('default', '{}'::jsonb)
  ON CONFLICT (id) DO NOTHING;

ALTER PUBLICATION supabase_realtime ADD TABLE public.company_state;
