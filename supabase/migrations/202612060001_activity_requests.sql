CREATE TABLE burda.activity_requests (
 id text PRIMARY KEY, period_id text NOT NULL REFERENCES burda.periods,
 ambassador_id text NOT NULL REFERENCES burda.ambassadors, title text NOT NULL,
 starts_on text NOT NULL, ends_on text NOT NULL, plan text NOT NULL,
 applicant text NOT NULL, created_at text NOT NULL,
 stage text NOT NULL DEFAULT 'submitted' CHECK(stage IN ('submitted','referred','approved','evaluated')),
 referred_by text, approved_by text, approved_at text, evaluated_by text, evaluated_at text,
 attendance integer CHECK(attendance BETWEEN 0 AND 1000000), outcome text,
 draft_id text UNIQUE REFERENCES burda.achievements,
 CHECK ((stage='evaluated')=(draft_id IS NOT NULL))
);
ALTER TABLE burda.activity_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON burda.activity_requests FROM PUBLIC, anon, authenticated;
CREATE INDEX activity_requests_owner_period ON burda.activity_requests(ambassador_id,period_id);
