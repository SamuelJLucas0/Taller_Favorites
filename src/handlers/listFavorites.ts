import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { QueryCommand } from "@aws-sdk/lib-dynamodb";
import { dynamo } from "../lib/dynamodb";
import { ok, unauthorized, internalError } from "../lib/response";
import { withCors } from "../common/cors";

const FAVORITES_TABLE = process.env.FAVORITES_TABLE!;

interface Favorite {
    userId: string;
    productId: string;
    name: string;   // ← Coincide con Product
    price: number;  // ← Coincide con Product
    addedAt: string;
}

async function listFavoritesHandler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    try {
        // 1. Obtener userId del authorizer
        const userId = event.requestContext.authorizer?.userId;
        
        if (!userId) {
            return unauthorized("Unauthorized");
        }

        // 2. Consultar DynamoDB
        const result = await dynamo.send(
            new QueryCommand({
                TableName: FAVORITES_TABLE,
                KeyConditionExpression: "userId = :userId",
                ExpressionAttributeValues: {
                    ":userId": userId
                },
                ScanIndexForward: false // Orden descendente (los más recientes primero)
            })
        );

        const favorites = result.Items as Favorite[] || [];

        // 3. Retornar respuesta
        return ok({
            count: favorites.length,
            favorites: favorites
        });

    } catch (error) {
        console.error("Error in listFavorites:", error);
        return internalError("Internal Server Error");
    }
}

export const listFavorites = withCors(listFavoritesHandler);