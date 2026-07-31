# Change contract: Gable measurements and Easy Bid

## Requested outcome
- Add gable measurements to the existing detailed estimate calculator.
- Add an Easy Bid section that prices a total square-foot amount.

## In scope
- Gable base width, peak height, thickness, and quantity.
- Triangle-area and board-foot calculation included in estimate totals.
- Easy Bid total square feet, remembered price-per-square-foot rate, and instant price.

## Out of scope
- Existing product pricing formulas.
- Customer, proposal, navigation, permissions, and database redesign.
- Production deployment.

## Acceptance criteria
- A 30 ft × 8 ft gable calculates 120 sq ft each.
- Quantity 2 at 2 inches adds 480 board feet.
- Easy Bid equals total square feet × saved rate.
- Existing rectangular estimate calculations still work.
