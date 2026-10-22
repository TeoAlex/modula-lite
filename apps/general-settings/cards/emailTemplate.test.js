import {
	htmlFromVisual,
	insertPlaceholder,
	placeholdersIn,
	visualPlaceholder,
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
	it('shows the body as paragraphs separated by blank lines, links as [label](url)', () => {
		expect(visualText(INVITATION)).toBe(
			'{{logo}}\n\n{{intro_text}}\n\n[{{gallery_name}}]({{gallery_link}})'
		);
	});

	it('shows a link inside a paragraph as a token, its label and URL as written', () => {
		expect(
			visualText(
				'<p>Your gallery: <a href="https://example.com/?a=1&amp;b=2">Tom &amp; Jo</a>.</p>'
			)
		).toBe(
			'Your gallery: [Tom &amp; Jo](https://example.com/?a=1&amp;b=2).'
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
			'{{logo}}\n\n{{submitted_by_text}}\n\n<strong>{{gallery_title}}</strong>\n\n{{selection_count}} image(s) were selected.\n\n[Review the selection in your gallery dashboard]({{gallery_edit_url}})\n\n[View gallery]({{gallery_url}})'
		);
	});

	it.each([
		['a table', '<table><tr><td>{{logo}}</td></tr></table>'],
		['a styled paragraph', '<p style="color:red">Hi</p>'],
		['an empty paragraph', '<p>Hi</p><p></p>'],
		['a list', '<p>Hi</p><ul><li>One</li></ul>'],
		['a comment', '<p>Hi</p><!-- note -->'],
		[
			'a link with a target',
			'<p><a href="{{gallery_url}}" target="_blank">View</a></p>',
		],
		[
			'a link with a style',
			'<p><a style="color:red" href="{{gallery_url}}">View</a></p>',
		],
		[
			'a link around other HTML',
			'<p><a href="{{gallery_url}}"><strong>View</strong></a></p>',
		],
		['link-token text', '<p>See [the docs](https://example.com)</p>'],
	])('is null for a body with %s', (_, body) => {
		expect(visualText(`<html><body>${body}</body></html>`)).toBeNull();
	});
});

describe('htmlFromVisual', () => {
	it('rewrites only the edited paragraph, with line breaks as <br>', () => {
		const text =
			'{{logo}}\n\nHello,\n{{intro_text}}\n\n[{{gallery_name}}]({{gallery_link}})';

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

	it('writes link tokens back as links, keeping kept paragraphs as written', () => {
		const stored =
			'<p><a  href="{{gallery_url}}" >View gallery</a></p><p>Bye</p>';
		const text =
			'Pick your photos: [{{gallery_name}}]({{gallery_link}}).\n\n[View gallery]({{gallery_url}})\n\nBye';

		expect(htmlFromVisual(text, stored)).toBe(
			'<p>Pick your photos: <a href="{{gallery_link}}">{{gallery_name}}</a>.</p>\n<p><a  href="{{gallery_url}}" >View gallery</a></p>\n<p>Bye</p>'
		);
	});

	it('writes a token label and URL as typed, without escaping them again', () => {
		expect(
			htmlFromVisual(
				'Go: [Tom &amp; Jo](https://example.com/?a=1&amp;b=2)',
				'<p>Old</p>'
			)
		).toBe(
			'<p>Go: <a href="https://example.com/?a=1&amp;b=2">Tom &amp; Jo</a></p>'
		);
	});

	it('leaves text that is not a whole token as text', () => {
		expect(
			htmlFromVisual('See [docs] (later) and [x](a b)', '<p>Old</p>')
		).toBe('<p>See [docs] (later) and [x](a b)</p>');
	});

	it.each([
		['the invitation template', INVITATION],
		[
			'links and inline HTML',
			"<p>Hi <strong>{{user_name}}</strong>,</p><p><A HREF='{{gallery_url}}'>View gallery</A></p>",
		],
	])('returns %s byte-identical when the text is unchanged', (_, stored) => {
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

describe('visualPlaceholder', () => {
	const invitation = [
		'{{logo}}',
		'{{gallery_name}}',
		'{{gallery_link}}',
		'{{intro_text}}',
	];
	const selection = ['{{gallery_title}}', '{{gallery_url}}'];

	it.each([
		[
			'{{gallery_link}}',
			invitation,
			'[{{gallery_name}}]({{gallery_link}})',
		],
		['{{gallery_url}}', selection, '[{{gallery_title}}]({{gallery_url}})'],
	])(
		'gives the link chip %s a whole link token when its label placeholder is there',
		(token, placeholders, inserted) => {
			expect(visualPlaceholder(token, placeholders)).toBe(inserted);
		}
	);

	it.each([
		['a label placeholder', '{{gallery_name}}', invitation],
		['a link without its label', '{{gallery_url}}', ['{{gallery_url}}']],
		['a link with no label pair', '{{gallery_edit_url}}', selection],
	])('gives %s as it is', (_, token, placeholders) => {
		expect(visualPlaceholder(token, placeholders)).toBe(token);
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
