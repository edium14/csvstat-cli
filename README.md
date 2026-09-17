# csvstat-cli

Print column count, null counts and min/max values for a CSV file. Cells such as
`null`, `NA` or an empty field count as nulls; a column is treated as numeric
when every present value parses as a number, otherwise values compare as text.

```sh
node --experimental-strip-types src/cli.ts table.csv
```

```
column  present  nulls  min   max
------  -------  -----  ----  ----
price   2        1      7     10
qty     1        2      2     2
rows: 3  columns: 2
```

Tests run with `node --experimental-strip-types --test tests/`.

Quoted fields with embedded newlines are not supported; one record per line.
