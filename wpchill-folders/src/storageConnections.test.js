/**
 * @jest-environment jsdom
 */

import {
	CREATE_BUCKET_VALUE,
	applyBucketSelection,
	bucketDropdownOptions,
	bucketsFromPayload,
	connectionsFromPayload,
	connectionsPath,
	emptyConnectionForm,
	normalizeConnection,
	validateConnectionFields,
} from './storageConnections';

describe('storageConnections', () => {
	test('connectionsPath builds wpchill-folders/v1 connections URL', () => {
		expect(
			connectionsPath('https://example.com/wp-json/wpchill-folders/v1/')
		).toBe('https://example.com/wp-json/wpchill-folders/v1/connections');
		expect(
			connectionsPath(
				'https://example.com/wp-json/wpchill-folders/v1',
				'abc'
			)
		).toBe(
			'https://example.com/wp-json/wpchill-folders/v1/connections/abc'
		);
		expect(
			connectionsPath(
				'https://example.com/wp-json/wpchill-folders/v1/',
				'test'
			)
		).toBe(
			'https://example.com/wp-json/wpchill-folders/v1/connections/test'
		);
	});

	test('normalizeConnection round-trips saved fields without requiring secret_key', () => {
		expect(
			normalizeConnection({
				id: 'c1',
				endpoint: 'https://s3.example.com',
				region: 'auto',
				access_key: 'AKIA',
				bucket: 'photos',
				has_secret: true,
			})
		).toEqual({
			id: 'c1',
			endpoint: 'https://s3.example.com',
			region: 'auto',
			access_key: 'AKIA',
			secret_key: '',
			bucket: 'photos',
			has_secret: true,
		});
	});

	test('connectionsFromPayload lists connections', () => {
		expect(
			connectionsFromPayload({
				connections: [
					{
						id: 'c1',
						endpoint: '',
						region: 'us-east-1',
						access_key: 'A',
						secret_key: 'S',
						bucket: 'b',
					},
				],
			})
		).toHaveLength(1);
		expect(connectionsFromPayload({})).toEqual([]);
	});

	test('validateConnectionFields requires bucket region access key and secret on create', () => {
		expect(
			validateConnectionFields({
				region: 'us-east-1',
				access_key: 'A',
				secret_key: 'S',
				bucket: 'b',
			})
		).toBeNull();
		expect(
			validateConnectionFields({
				region: 'us-east-1',
				access_key: 'A',
				secret_key: 'S',
				bucket: '',
			})
		).toBe('Bucket is required.');
		expect(
			validateConnectionFields(
				{
					region: 'us-east-1',
					access_key: 'A',
					secret_key: '',
					bucket: 'b',
				},
				{ requireSecret: false }
			)
		).toBeNull();
	});

	test('emptyConnectionForm seeds edit without forcing secret', () => {
		expect(
			emptyConnectionForm({ bucket: 'photos', region: 'auto' })
		).toEqual({
			endpoint: '',
			region: 'auto',
			access_key: '',
			secret_key: '',
			bucket: 'photos',
		});
	});

	test('connectionsPath buckets and create-bucket stay on wpchill-folders/v1', () => {
		expect(
			connectionsPath(
				'https://example.com/wp-json/wpchill-folders/v1/',
				'buckets'
			)
		).toBe(
			'https://example.com/wp-json/wpchill-folders/v1/connections/buckets'
		);
		expect(
			connectionsPath(
				'https://example.com/wp-json/wpchill-folders/v1/',
				'create-bucket'
			)
		).toBe(
			'https://example.com/wp-json/wpchill-folders/v1/connections/create-bucket'
		);
	});

	test('bucketsFromPayload lists names from ListBuckets', () => {
		expect(bucketsFromPayload({ buckets: ['archives', 'photos'] })).toEqual(
			['archives', 'photos']
		);
		expect(bucketsFromPayload({})).toEqual([]);
		expect(bucketsFromPayload({ buckets: ['', 2, 'photos'] })).toEqual([
			'photos',
		]);
	});

	test('validateConnectionFields can skip bucket so credentials load ListBuckets', () => {
		expect(
			validateConnectionFields(
				{
					region: 'us-east-1',
					access_key: 'A',
					secret_key: 'S',
					bucket: '',
				},
				{ requireBucket: false }
			)
		).toBeNull();
		expect(
			validateConnectionFields({
				region: 'us-east-1',
				access_key: 'A',
				secret_key: 'S',
				bucket: '',
			})
		).toBe('Bucket is required.');
	});

	test('bucketDropdownOptions lists existing buckets plus Create bucket', () => {
		expect(
			bucketDropdownOptions(['archives', 'photos'], {
				createLabel: 'Create bucket',
			})
		).toEqual([
			{ label: 'archives', value: 'archives' },
			{ label: 'photos', value: 'photos' },
			{ label: 'Create bucket', value: CREATE_BUCKET_VALUE },
		]);
		expect(
			bucketDropdownOptions(['archives'], {
				storedBucket: 'photos',
				createLabel: 'Create bucket',
			})
		).toEqual([
			{ label: 'photos', value: 'photos' },
			{ label: 'archives', value: 'archives' },
			{ label: 'Create bucket', value: CREATE_BUCKET_VALUE },
		]);
	});

	test('applyBucketSelection keeps create action off the saved bucket field', () => {
		expect(
			applyBucketSelection(CREATE_BUCKET_VALUE, { bucket: 'photos' })
		).toEqual({ creating: true, bucket: 'photos' });
		expect(applyBucketSelection('archives', { bucket: 'photos' })).toEqual({
			creating: false,
			bucket: 'archives',
		});
	});
});
