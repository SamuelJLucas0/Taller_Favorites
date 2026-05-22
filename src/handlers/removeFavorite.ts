import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { DeleteCommand } from "@aws-sdk/lib-dynamodb";
import { dynamo } from "../lib/dynamodb";
import { ok, badRequest, unauthorized, internalError, notFound } from "../lib/response";
import { withCors } from "../common/cors";

const FAVORITES_TABLE = process.env.FAVORITES_TABLE!;

async function removeFavoriteHandler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    try {
        // 1. Obtener userId del authorizer
        const userId = event.requestContext.authorizer?.userId;
        
        if (!userId) {
            return unauthorized("Unauthorized");
        }

        // 2. Obtener productId de los path parameters
        const productId = event.pathParameters?.productId;
        
        if (!productId) {
            return badRequest("Product ID is required");
        }

        // 3. Eliminar de DynamoDB
        const result = await dynamo.send(
            new DeleteCommand({
                TableName: FAVORITES_TABLE,
                Key: {
                    userId: userId,
                    productId: productId
                },
                ReturnValues: "ALL_OLD" // Para verificar si existía
            })
        );

        // 4. Verificar si existía
        if (!result.Attributes) {
            return notFound("Not Found");
        }

        // 5. Retornar respuesta exitosa
        return ok({
            message: "Product removed from favorites successfully",
            productId: productId
        });

    } catch (error) {
        console.error("Error in removeFavorite:", error);
        return internalError("Internal Server Error");
    }
}

export const removeFavorite = withCors(removeFavoriteHandler);