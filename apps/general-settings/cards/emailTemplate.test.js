import {
	htmlFromVisual,
	insertPlaceholder,
	placeholdersIn,
	visualText,
} from './emailTemplate';

/**
 * Pro's invitation template file (`client-invitation.html`).
 */
const INVITATION = `<!doctype html>
<html>
	<head>
		<meta charset="UTF-8" />
		<title>{{subject}}</title>
	</head>
	<body>
		{{logo}}
		<p>{{intro_text}}</p>
		<a href="{{gallery_link}}">{{gallery_name}}</a>
	</body>
</html>
`;

describe('visualText', () => {
	it('shows the body as paragraphs separated by blank lines', () => {
		expect(visualText(INVITATION)).toBe(
			'{{logo}}\n\n{{intro_text}}\n\n<a href="{{gallery_link}}">{{gallery_name}}</a>'
		);
	});

	it('shows <br> as a new line, and source line breaks as spaces', () => {
		expect(
			visualText(
				'<p>Hi,<br />\n\t\tthanks for\n\t\tchoosing</p><p>Bye</p>'
			)
		).toBe('Hi,\nthanks for choosing\n\nBye');
	});

	it("shows Pro's photographer notification template, inline HTML as written", () => {
		const selection = `<!doctype html>
<html>
	<body>
		{{logo}}
		<p>{{submitted_by_text}}</p>
		<p><strong>{{gallery_title}}</strong></p>
		<p>{{selection_count}} image(s) were selected.</p>
		<p><a href="{{gallery_edit_url}}">Review the selection in your gallery dashboard</a></p>
		<p><a href="{{gallery_url}}">View gallery</a></p>
	</body>
</html>`;

		expect(visualText(selection)).toBe(
			'{{logo}}\n\n{{submitted_by_text}}\n\n<strong>{{gallery_title}}</strong>\n\n{{selection_count}} image(s) were selected.\n\n<a href="{{gallery_edit_url}}">Review the selection in your gallery dashboard</a>\n\n<a href="{{gallery_url}}">View gallery</a>'
		);
	});

	it.each([
		['a table', '<table><tr><td>{{logo}}</td></tr></table>'],
		['a styled paragraph', '<p style="color:red">Hi</p>'],
		['an empty paragraph', '<p>Hi</p><p></p>'],
		['a list', '<p>Hi</p><ul><li>One</li></ul>'],
		['a comment', '<p>Hi</p><!-- note -->'],
	])('is null for a body with %s', (_, body) => {
		expect(visualText(`<html><body>${body}</body></html>`)).toBeNull();
	});
});

describe('htmlFromVisual', () => {
	it('rewrites only the edited paragraph, with line breaks as <br>', () => {
		const text =
			'{{logo}}\n\nHello,\n{{intro_text}}\n\n<a href="{{gallery_link}}">{{gallery_name}}</a>';

		expect(htmlFromVisual(text, INVITATION)).toBe(`<!doctype html>
<html>
	<head>
		<meta charset="UTF-8" />
		<title>{{subject}}</title>
	</head>
	<body>
		{{logo}}
		<p>Hello,<br>{{intro_text}}</p>
		<a href="{{gallery_link}}">{{gallery_name}}</a>
	</body>
</html>
`);
	});

	it('keeps links as written, in new and in kept paragraphs', () => {
		const stored = '<p><a href="{{gallery_url}}">View gallery</a></p>';
		const text =
			'Pick your photos:\n<a href="{{gallery_link}}">{{gallery_name}}</a>\n\n<a href="{{gallery_url}}">View gallery</a>';

		expect(visualText(stored)).toBe(
			'<a href="{{gallery_url}}">View gallery</a>'
		);
		expect(htmlFromVisual(text, stored)).toBe(
			'<p>Pick your photos:<br><a href="{{gallery_link}}">{{gallery_name}}</a></p>\n<p><a href="{{gallery_url}}">View gallery</a></p>'
		);
	});

	it('returns the stored HTML when the text is unchanged', () => {
		const stored =
			'<p>Hi <strong>{{user_name}}</strong>,</p><p><a href="{{gallery_url}}">View gallery</a></p>';

		expect(htmlFromVisual(visualText(stored), stored)).toBe(stored);
	});
});

describe('placeholdersIn', () => {
	it("lists the placeholders Pro's help names, once each, in order", () => {
		const help =
			'Available placeholders: <code>{{logo}}</code>, <code>{{gallery_name}}</code>, <code>{{subject}}</code><br />Tip: {{logo}} goes first.';

		expect(placeholdersIn(help)).toEqual([
			'{{logo}}',
			'{{gallery_name}}',
			'{{subject}}',
		]);
	});

	it('is empty without help', () => {
		expect(placeholdersIn(undefined)).toEqual([]);
	});
});

describe('insertPlaceholder', () => {
	it('replaces the selection and puts the cursor after the token', () => {
		expect(
			insertPlaceholder('Hi NAME, thanks', '{{user_name}}', {
				start: 3,
				end: 7,
			})
		).toEqual({ value: 'Hi {{user_name}}, thanks', caret: 16 });
	});

	it('adds to the last paragraph without a cursor (Visual text)', () => {
		expect(insertPlaceholder('Hi,\n\nThanks', '{{logo}}', null)).toEqual({
			value: 'Hi,\n\nThanks {{logo}}',
			caret: 20,
		});
	});

	it('adds inside the last paragraph of the body without a cursor (Code)', () => {
		const html = '<html>\n<body>\n<p>Hi</p>\n<p>Bye</p>\n</body>\n</html>';

		expect(insertPlaceholder(html, '{{subject}}', null)).toEqual({
			value: '<html>\n<body>\n<p>Hi</p>\n<p>Bye {{subject}}</p>\n</body>\n</html>',
			caret: 42,
		});
	});
});
