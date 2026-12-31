You are most likely missing overflow-x-auto on the wrapper \<div\> directly around the \<table\>, combined with min-w-0 on its parent flex/grid container.  
Here is the exact chain to check in FilingsLedger.tsx (and App.tsx):

1. **Table wrapper (most common):**

```ts
<div className="mt-4 w-full max-w-full overflow-x-auto">
  <table className="w-full min-w-[640px] border-collapse text-left text-xs">
    ...
  </table>
</div>
```

Without overflow-x-auto directly on the parent of \<table\>, the table pushes the card (and the whole \<body\>) wider than the viewport. Adding min-w-\[640px\] keeps columns readable while forcing the scrollbar strictly inside the wrapper.

2. **Card / Grid parent (**min-w-0**):**  
3. If \<section id="ledger"\> sits inside a CSS Grid or Flexbox container (like grid in App.tsx), add min-w-0 to that section and any intermediate grid/flex child:

```ts
<section
  id="ledger"
  className="min-w-0 overflow-hidden scroll-mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
>
```

Flex/grid items default to min-width: auto, which lets a wide child ignore overflow-x-auto and expand the whole page instead.

3. **Mobile card view (**md:hidden**):**  
4. If you are seeing the *table* on a phone screen at all, also double-check that the mobile list has md:hidden and the table wrapper has hidden md:block overflow-x-auto so the stacked cards render on small screens instead of the desktop table.