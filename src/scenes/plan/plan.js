/** The plan on the sheet. It is the example that GrindLog shows, in the form in which GrindLog keeps a track. */
export const PLAN = {
  name: 'Data Structures',
  sub: 'Interview practice',
  color: '#e6b46a',
  sections: [
    {
      title: 'Arrays',
      items: [
        { text: 'Two Sum', tag: 'Easy', num: '1' },
        { text: 'Product of Array Except Self', tag: 'Medium', num: '238' },
        { text: '3Sum', tag: 'Medium', num: '15' },
      ],
    },
    {
      title: 'Trees',
      items: [
        { text: 'Invert Binary Tree', tag: 'Easy', num: '226' },
        { text: 'Binary Tree Maximum Path Sum', tag: 'Hard', num: '124' },
      ],
    },
  ],
};

const slugs = {
  1: 'two-sum',
  238: 'product-of-array-except-self',
  15: '3sum',
  226: 'invert-binary-tree',
  124: 'binary-tree-maximum-path-sum',
};

export const topics = PLAN.sections.flatMap(({ items }) => items);

/** The file that GrindLog writes when you share a plan. What is done is not in it. */
export const sharedPlan = () => ({
  ...PLAN,
  sections: PLAN.sections.map(({ title, items }) => ({
    title,
    items: items.map(({ text, tag, num }) => ({ text, tag, num, links: [{ t: 'leetcode.com', u: `https://leetcode.com/problems/${slugs[num]}/` }] })),
  })),
});
