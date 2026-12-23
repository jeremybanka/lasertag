# Goods yard

A shop's back office: orders, goods, customers and reviews, each a table with the
open record beside it. Take it for several kinds of record that refer to each other.

Start in [GoodsYard.tsx](GoodsYard.tsx), then open the book you want to change:
[OrdersBook.tsx](OrdersBook.tsx), [GoodsBook.tsx](GoodsBook.tsx),
[CustomersBook.tsx](CustomersBook.tsx) or [ReviewsBook.tsx](ReviewsBook.tsx). Each
has its table and its record. For how to copy it and what a project needs, see
[the templates' README](https://github.com/jeremybanka/lasertag/blob/main/packages/overlake/templates/README.md).

## Put your own data in

1. In `data.ts`, make `Order`, `Good`, `Customer` and `Review` your own. An order
   refers to its customer and its goods by `id`.
2. Set the four atoms, wherever your application starts:

   ```ts
   import { setState } from "atom.io"

   import {
   	customersAtom,
   	goodsAtom,
   	ordersAtom,
   	reviewsAtom,
   } from "./goods-yard/state.ts"

   setState(customersAtom, await fetchCustomers())
   setState(goodsAtom, await fetchGoods())
   setState(ordersAtom, await fetchOrders())
   setState(reviewsAtom, await fetchReviews())
   ```

   Orders and reviews are shown in the order they are in: put the newest first.

3. Delete `sample.ts`, and the call to `openSample`.

Money is in cents, and moments are in milliseconds since the epoch.

## Change it

- **A column of a table:** the `columns` at the top of its ledger. A column is a name,
  a width and what to write in it. `wide` ones are left out where there is no room.
- **What the open record shows:** its sheet, in the same file.
- **The good's form:** what is changed waits in `goodDraftsAtom`, for each good its
  own, until `keepGood` or `putGoodBack` in `state.ts`.
- **Something else to do to a record:** a function in `state.ts` beside
  `setOrderState`, which makes its change in `yardDeeds.done` so that it can be undone.
- **The filters:** `FACETS` in `state.ts`, and the selector of that book under it.
- **One book fewer:** delete its file, then its line in `GoodsYard.tsx`, and in
  `state.ts` its view, its facets, its selector and its list. TypeScript points at
  whatever is left.
- **One book more:** the same places, the other way around. `CustomersBook.tsx` is the
  shortest to begin from.
