# Change contract: Employee daily-rate pay

## Requested outcome
Add Daily as an employee pay type.

## In scope
- Daily pay option and daily-rate field on employee records.
- Weekly payroll gross pay based on unique workdays with recorded field sessions.
- Daily-rate display in roster and payroll.

## Out of scope
- Changing hourly overtime rules.
- Changing salary calculations.
- Timeclock, tax withholding, or payroll-provider integration.
- Production deployment.

## Acceptance criteria
- Two sessions on one calendar day count as one paid day.
- Sessions on three separate days count as three paid days.
- Gross daily pay equals unique workdays × daily rate.
- Hourly and salary payroll remain unchanged.
